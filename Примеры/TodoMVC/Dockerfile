FROM 1c-element:10.0.4

WORKDIR /app
COPY Библиотеки /app/Библиотеки
COPY Примеры/TodoMVC /app/Примеры/TodoMVC

EXPOSE 8081

CMD ["Примеры/TodoMVC/Приложение.sbsl", "8081", "0.0.0.0"]
