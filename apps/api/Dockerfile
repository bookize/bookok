# 빌드 컨텍스트: 레포 루트 (docker build -f apps/api/Dockerfile .)
FROM node:22-slim AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci -w @bookok/api -w @bookok/shared --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @bookok/shared && npm run build -w @bookok/api \
 && npm prune --omit=dev -w @bookok/api -w @bookok/shared

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo/node_modules node_modules
COPY --from=build /repo/packages/shared/package.json packages/shared/
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=build /repo/apps/api/package.json apps/api/
COPY --from=build /repo/apps/api/dist apps/api/dist
USER node
CMD ["node", "apps/api/dist/index.js"]
