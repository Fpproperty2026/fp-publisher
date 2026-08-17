FROM node:20-slim

WORKDIR /app

# python3/make/g++ are for better-sqlite3's native build step;
# python3-pip + the two packages below run the Pillar 2 news aggregator.
RUN apt-get update && apt-get install -y python3 python3-pip make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json ./
RUN npm install --omit=dev

COPY . .
RUN pip3 install --break-system-packages --no-cache-dir -r news/requirements.txt

# data/ and uploads/ should be mounted as a persistent volume in production
# (see DEPLOYMENT.md) so posts and media survive restarts/redeploys.
RUN mkdir -p data uploads

EXPOSE 4000
CMD ["node", "server.js"]
