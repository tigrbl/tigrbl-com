FROM node:22-alpine AS build
RUN apk add --no-cache fontconfig font-dejavu
WORKDIR /app
ARG SOURCE_COMMIT=unknown
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build \
    && printf '{"commit":"%s"}\n' "$SOURCE_COMMIT" > dist/deployment.json

FROM nginx:1.30.7-alpine@sha256:caf4e1e032a20f9c3c5e28fc7f25ffd768ad8677b4975c54193075997b3a97e3
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
