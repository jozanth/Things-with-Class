FROM nginx:alpine

LABEL org.opencontainers.image.title="Laboratório de POO"
LABEL org.opencontainers.image.description="Laboratório estático e offline de orientação a objetos em Python 3"
LABEL org.opencontainers.image.source="https://github.com/jozanth/Things-with-Class"

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY index.html tests.html 404.html .nojekyll manifest.webmanifest sw.js README.md LICENSE /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY icons/ /usr/share/nginx/html/icons/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
