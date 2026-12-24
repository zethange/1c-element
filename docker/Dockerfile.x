FROM debian:trixie-slim

# Нативный executor-x требует glibc, libstdc++ и zlib; Java не нужна.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libstdc++6 zlib1g \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/e1c
COPY script_x_linux_10.0.4/executor script_x_linux_10.0.4/README_LINUX.md /opt/e1c/
COPY script_x_linux_10.0.4/bin /opt/e1c/bin
COPY script_x_linux_10.0.4/config /opt/e1c/config
COPY script_x_linux_10.0.4/licenses /opt/e1c/licenses

RUN groupadd --system e1c \
    && useradd --system --gid e1c --home-dir /workspace --create-home e1c \
    && mkdir -p /opt/e1c/logs \
    && chown -R e1c:e1c /opt/e1c/logs /workspace

USER e1c
WORKDIR /workspace

ENTRYPOINT ["/opt/e1c/executor"]
