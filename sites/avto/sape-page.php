<?php
// sape-page.php — внутренний эндпоинт SAPE-бэклинков.
// Вызывается из Nuxt (server/api/sape-block.ts) через Caddy на порту 8090
// (порт доступен только внутри docker-сети, наружу не публикуется).
//
// Параметры:
//   site  — папка сайта (пока только avto)
//   host  — домен страницы (используется для запроса к dispenser.globalbacklinks.com)
//   uri   — путь страницы (REQUEST_URI)
//   force=1 — принудительно показать check-code (для ручной проверки установки)
//   debug=1 — добавить отладочный вывод

header('Content-Type: text/html; charset=utf-8');

$site  = isset($_GET['site']) ? preg_replace('/[^a-z0-9_-]/i', '', (string)$_GET['site']) : 'avto';
$roots = ['avto' => __DIR__];
if (!isset($roots[$site])) {
    http_response_code(400);
    exit;
}

$hash = '44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af';
$file = $roots[$site] . DIRECTORY_SEPARATOR . $hash . DIRECTORY_SEPARATOR . 'backlinks.php';
if (!is_file($file)) {
    http_response_code(500);
    exit;
}

// Код пользователя SAPE = имя папки (hash). backlinks.php требует эту константу.
if (!defined('_BACKLINKS_USER')) {
    define('_BACKLINKS_USER', $hash);
}

require_once $file;

$host = isset($_GET['host']) ? trim((string)$_GET['host']) : '';
$uri  = isset($_GET['uri']) ? (string)$_GET['uri'] : '/';
if ($host === '' || $uri === '') {
    http_response_code(400);
    exit;
}

$options = array(
    'host'              => $host,
    'request_uri'       => $uri,
    'charset'           => 'UTF-8',
    'fetch_remote_type' => 'file_get_contents',
    'socket_timeout'    => 5,
);
if (!empty($_GET['force'])) {
    $options['force_show_code'] = true;
}
if (!empty($_GET['debug'])) {
    $options['debug'] = true;
}

ob_start();
try {
    $client = new BACKLINKS_client($options);
    $html   = $client->return_block_links(2);
} catch (Throwable $e) {
    ob_end_clean();
    http_response_code(500);
    exit;
}
echo ob_get_clean();