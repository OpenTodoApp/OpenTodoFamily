# The public demo (demo-family.open-todo.app): a static site, no server of ours behind it.
#   docker build -f demo/Dockerfile -t opentodofamily-demo . && docker run -p 8080:8080 opentodofamily-demo
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY web/ ./
ARG SOURCE_COMMIT
RUN SOURCE_COMMIT=$SOURCE_COMMIT npm run build:demo

# nginx's own image, as the websites: the unprivileged one stopped at 1.30.6, without nginx's later security fixes.
FROM nginx:1.30-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
COPY demo/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web /web/dist-demo /usr/share/nginx/html
# The system packages' fixes since the base image was built (after the pages, so a new build does not reuse an old
# layer), and what nginx writes, for a user that is not root.
RUN apk upgrade --no-cache \
  && sed -i -e 's,^pid .*,pid /tmp/nginx.pid;,' -e '/^user /d' /etc/nginx/nginx.conf \
  && chown -R nginx:nginx /var/cache/nginx
USER nginx
EXPOSE 8080
