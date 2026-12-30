FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
COPY assets/uploads /usr/share/nginx/html/assets/uploads
COPY dist /usr/share/nginx/html/dist
COPY media /usr/share/nginx/html/media
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
