<?php
// sape-bridge.php — возвращает HTML блока Sape для указанного сайта.
// Вызывается из Nuxt через server/api/ads.ts (локальный FastCGI запрос через Caddy/Nginx).

header('Content-Type: text/html; charset=utf-8');

$userCode = $_ENV['SAPE_USER_CODE'] ?? $_GET['user_code'] ?? '';
$siteId   = $_GET['site_id'] ?? '';
$maxLinks = (int)($_GET['max_links'] ?? 2);

// Если SAPE не настроен — возвращаем пустой HTML (без ошибок).
if (empty($userCode)) {
    echo '<!-- Sape disabled: no user_code -->';
    return;
}

// Заглушка: реальная интеграция с Sape API требует SAPE_HASH / токен.
echo '<!-- Sape bridge: user_code=' . htmlspecialchars($userCode, ENT_QUOTES) . ' -->';
