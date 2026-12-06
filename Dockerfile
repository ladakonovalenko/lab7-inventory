FROM node:24-alpine

WORKDIR /usr/src/app

# Спершу лише package*.json: шар із залежностями перебудовується, тільки коли вони змінюються
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 8080

# Аргументи командного рядка беруться зі змінних оточення, які compose передає з .env
CMD node main.js --host "$SERVER_HOST" --port "$SERVER_PORT" --photos-dir "$PHOTOS_DIR"
