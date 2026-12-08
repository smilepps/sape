<?php
// sape-page.php — внутренний эндпоинт SAPE-бэклинков.
// Вызывается из Nuxt (server/api/sape-block.ts) через Caddy на порту 8090
// (порт доступен только внутри docker-сети, наружу не публикуется).
//
// Параметры:
//   site  — папка сайта (пока только avto)
//   host  — домен страницы (используется для запроса к dispenser.globalbacklinks.com)
//   uri   — путь страницы (REQUEST_URI)
//   debug=1 — добавить отладочный вывод
// Check-code выводится на любую страницу, где ещё нет назначенных ссылок.

header('Content-Type: text/html; charset=utf-8');

$site  = isset($_GET['site']) ? preg_replace('/[^a-z0-9_-]/i', '', (string)$_GET['site']) : 'avto';
// Корни сайтов: папка sites/<site>, внутри — папка с кодом пользователя (hash) и backlinks.php.
$roots = [
    'avto'  => __DIR__,
    'stroy' => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'stroy',
];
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

/**
 * Мост совместимости: сервер SAPE (dispenser.globalbacklinks.com) отдаёт ключи
 * вида __sape_*, а клиент backlinks.php 1.5.6 ожидает __backlinks_*.
 * Подкласс нормализует ключи, не изменяя сам backlinks.php.
 */
class BACKLINKS_client_sape extends BACKLINKS_client
{
    protected function _set_data($data)
    {
        if (is_array($data)) {
            $map = array(
                '__sape_delimiter__'               => '__backlinks_delimiter__',
                '__sape_teasers__'                 => '__backlinks_teasers__',
                '__sape_page_obligatory_output__'  => '__backlinks_page_obligatory_output__',
                '__sape_new_url__'                 => '__backlinks_new_url__',
                '__sape_new_teasers_block__'       => '__backlinks_new_teasers_block__',
                '__sape_show_only_block__'         => '__backlinks_show_only_block__',
                '__sape_block_tpl__'               => '__backlinks_block_tpl__',
                '__sape_block_tpl_options__'       => '__backlinks_block_tpl_options__',
                '__sape_block_uri_idna__'          => '__backlinks_block_uri_idna__',
            );
            foreach ($map as $old => $new) {
                if (array_key_exists($old, $data) && !array_key_exists($new, $data)) {
                    $data[$new] = $data[$old];
                }
            }
        }
        return parent::_set_data($data);
    }
}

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
    // Всегда показываем check-code, если на страницу ещё не назначены ссылки.
    // Когда SAPE назначит бэклинки конкретному URI — они имеют приоритет
    // (см. BACKLINKS_client::_set_data: ссылки URI проверяются раньше).
    'force_show_code'   => true,
);
if (!empty($_GET['debug'])) {
    $options['debug'] = true;
}

ob_start();
try {
    $client = new BACKLINKS_client_sape($options);
    $html   = $client->return_block_links(2);
    echo $html;
} catch (Throwable $e) {
    ob_end_clean();
    http_response_code(500);
    exit;
}
echo ob_get_clean();