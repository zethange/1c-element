const API_URL = '/api/todos';

async function api(path, options = {}) {
    const init = { ...options };
    if (options.body !== undefined) {
        init.headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        };
    }
    const response = await fetch(API_URL + path, init);
    if (response.status === 204) {
        return null;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const message = data && data.error ? data.error : `Ошибка запроса (${response.status})`;
        throw new Error(message);
    }
    return data;
}

function pluralize(number, forms) {
    const n10 = number % 10;
    const n100 = number % 100;
    if (n10 === 1 && n100 !== 11) {
        return forms[0];
    }
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) {
        return forms[1];
    }
    return forms[2];
}

class TodoApp {
    constructor() {
        this.todos = [];
        this.filter = this.readFilter();
        this.errorTimer = null;

        this.newTodo = document.getElementById('new-todo');
        this.toggleAll = document.getElementById('toggle-all');
        this.main = document.getElementById('main');
        this.list = document.getElementById('todo-list');
        this.footer = document.getElementById('footer');
        this.count = document.getElementById('todo-count');
        this.clearCompleted = document.getElementById('clear-completed');
        this.error = document.getElementById('error');
        this.filters = Array.from(document.querySelectorAll('.filters a'));

        this.bindEvents();
        this.load();
    }

    readFilter() {
        const hash = window.location.hash.replace(/^#\/?/, '');
        return hash === 'active' || hash === 'completed' ? hash : 'all';
    }

    bindEvents() {
        this.newTodo.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') {
                return;
            }
            event.preventDefault();
            const title = this.newTodo.value.trim();
            if (title) {
                this.add(title);
            }
        });

        this.toggleAll.addEventListener('change', () => {
            this.toggleAllTodos(this.toggleAll.checked);
        });

        this.clearCompleted.addEventListener('click', () => {
            this.clearCompletedTodos();
        });

        window.addEventListener('hashchange', () => {
            this.filter = this.readFilter();
            this.render();
        });
    }

    showError(error) {
        clearTimeout(this.errorTimer);
        this.error.textContent = error && error.message ? error.message : String(error);
        this.error.hidden = false;
        this.errorTimer = setTimeout(() => {
            this.error.hidden = true;
        }, 4000);
    }

    async load() {
        try {
            const todos = await api('');
            this.todos = Array.isArray(todos) ? todos : [];
            this.render();
        } catch (error) {
            this.showError(error);
        }
    }

    async add(title) {
        try {
            await api('', {
                method: 'POST',
                body: JSON.stringify({ Название: title }),
            });
            this.newTodo.value = '';
            await this.load();
        } catch (error) {
            this.showError(error);
        }
    }

    async update(todo, patch) {
        try {
            await api('/' + todo.Ид, {
                method: 'PATCH',
                body: JSON.stringify(patch),
            });
        } catch (error) {
            this.showError(error);
        }
        await this.load();
    }

    async remove(todo) {
        try {
            await api('/' + todo.Ид, { method: 'DELETE' });
        } catch (error) {
            this.showError(error);
        }
        await this.load();
    }

    async toggleAllTodos(completed) {
        const changed = this.todos.filter((todo) => Boolean(todo.Готово) !== completed);
        if (changed.length === 0) {
            this.render();
            return;
        }
        try {
            await Promise.all(changed.map((todo) => api('/' + todo.Ид, {
                method: 'PATCH',
                body: JSON.stringify({ Готово: completed }),
            })));
        } catch (error) {
            this.showError(error);
        }
        await this.load();
    }

    async clearCompletedTodos() {
        const completed = this.todos.filter((todo) => todo.Готово);
        if (completed.length === 0) {
            return;
        }
        try {
            await Promise.all(completed.map((todo) => api('/' + todo.Ид, { method: 'DELETE' })));
        } catch (error) {
            this.showError(error);
        }
        await this.load();
    }

    startEdit(item, todo) {
        if (item.classList.contains('editing')) {
            return;
        }
        item.classList.add('editing');

        const input = document.createElement('input');
        input.className = 'edit';
        input.maxLength = 500;
        input.value = todo.Название;
        item.appendChild(input);
        input.focus();
        input.select();

        let finished = false;
        const finish = (save) => {
            if (finished) {
                return;
            }
            finished = true;
            const title = input.value.trim();
            if (save && !title) {
                this.remove(todo);
            } else if (save && title !== todo.Название) {
                this.update(todo, { Название: title });
            } else {
                item.classList.remove('editing');
                input.remove();
            }
        };

        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                finish(true);
            } else if (event.key === 'Escape') {
                event.preventDefault();
                finish(false);
            }
        });
        input.addEventListener('blur', () => finish(true));
    }

    render() {
        const activeCount = this.todos.filter((todo) => !todo.Готово).length;
        const completedCount = this.todos.length - activeCount;
        const hasTodos = this.todos.length > 0;

        this.main.classList.toggle('hidden', !hasTodos);
        this.footer.classList.toggle('hidden', !hasTodos);
        this.toggleAll.checked = hasTodos && activeCount === 0;
        this.toggleAll.indeterminate = activeCount > 0 && completedCount > 0;
        this.count.textContent = `Осталось ${activeCount} ${pluralize(activeCount, ['дело', 'дела', 'дел'])}`;
        this.clearCompleted.classList.toggle('hidden', completedCount === 0);

        for (const link of this.filters) {
            link.classList.toggle('selected', link.dataset.filter === this.filter);
        }

        this.list.textContent = '';
        const visible = this.todos.filter((todo) => {
            if (this.filter === 'active') {
                return !todo.Готово;
            }
            if (this.filter === 'completed') {
                return Boolean(todo.Готово);
            }
            return true;
        });

        for (const todo of visible) {
            this.list.appendChild(this.renderTodo(todo));
        }
    }

    renderTodo(todo) {
        const item = document.createElement('li');
        item.dataset.id = String(todo.Ид);
        if (todo.Готово) {
            item.classList.add('completed');
        }

        const view = document.createElement('div');
        view.className = 'view';

        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.className = 'toggle';
        toggle.checked = Boolean(todo.Готово);
        toggle.setAttribute('aria-label', 'Отметить задачу выполненной');
        toggle.addEventListener('change', () => {
            this.update(todo, { Готово: toggle.checked });
        });

        const label = document.createElement('label');
        label.textContent = todo.Название;
        label.addEventListener('dblclick', () => {
            this.startEdit(item, todo);
        });

        const destroy = document.createElement('button');
        destroy.type = 'button';
        destroy.className = 'destroy';
        destroy.setAttribute('aria-label', 'Удалить задачу');
        destroy.textContent = '×';
        destroy.addEventListener('click', () => {
            this.remove(todo);
        });

        view.appendChild(toggle);
        view.appendChild(label);
        view.appendChild(destroy);
        item.appendChild(view);
        return item;
    }
}

new TodoApp();
