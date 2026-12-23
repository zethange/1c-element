FROM eclipse-temurin:21-jre-alpine

RUN apk add --no-cache bash

WORKDIR /opt/e1c
COPY script_u_10.0.4/executor script_u_10.0.4/README.md /opt/e1c/
COPY script_u_10.0.4/config /opt/e1c/config
COPY script_u_10.0.4/lib /opt/e1c/lib
COPY script_u_10.0.4/licenses /opt/e1c/licenses

RUN addgroup -S e1c \
    && adduser -S -G e1c -h /workspace e1c \
    && mkdir -p /opt/e1c/logs /workspace \
    && chown -R e1c:e1c /opt/e1c/logs /workspace

USER e1c
WORKDIR /workspace

ENTRYPOINT ["/opt/e1c/executor"]
