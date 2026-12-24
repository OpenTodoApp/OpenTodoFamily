# The public demo (demo-family.open-todo.app): a static site, no server of ours behind it.
#   docker build -f demo/Dockerfile -t opentodofamily-demo . && docker run -p 8080:8080 opentodofamily-demo
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY web/ ./
ARG SOURCE_COMMIT
RUN SOURCE_COMMIT=$SOURCE_COMMIT npm run build:demo

FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
COPY demo/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web /web/dist-demo /usr/share/nginx/html
