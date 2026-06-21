# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

ARG VITE_API_URL
ARG VITE_AGENT_CORE_URL

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_AGENT_CORE_URL=$VITE_AGENT_CORE_URL

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# Runtime stage
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]