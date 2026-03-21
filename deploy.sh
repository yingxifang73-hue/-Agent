#!/bin/bash
echo "📦 拉取最新代码..."
git pull

echo "🔨 重新构建并启动..."
docker compose up -d --build

echo "✅ 部署完成！访问 http://42.193.154.49"
