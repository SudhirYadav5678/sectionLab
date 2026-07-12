FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
COPY apps/preview-worker/package.json apps/preview-worker/package.json
COPY packages/shopify-preview/package.json packages/shopify-preview/package.json
RUN npm install

FROM deps AS build
COPY . .
RUN npm run build -w apps/preview-worker

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S sectionlab && adduser -S sectionlab -G sectionlab
COPY --from=build /app .
USER sectionlab
CMD ["npm", "run", "start", "-w", "apps/preview-worker"]
