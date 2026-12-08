<?php
// временная отладка клиента SAPE
define('_BACKLINKS_USER', '44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af');
require __DIR__ . '/44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af/backlinks.php';

$o = [
    'host'              => 'xn---24-5cdkt0dfvpe9b.xn--p1ai',
    'request_uri'       => '/',
    'charset'           => 'UTF-8',
    'fetch_remote_type' => 'file_get_contents',
    'force_show_code'   => true,
    'debug'             => true,
];
$c = new BACKLINKS_client($o);
$html = $c->return_block_links(2);
echo 'HTML [', strlen($html), ']: ', $html, PHP_EOL;

$r = new ReflectionClass($c);
foreach (['_links', '_links_page', '_db_file', '_is_our_bot', '_cache_lifetime', '_force_update_db', '_split_data_file'] as $p) {
    if ($r->hasProperty($p)) {
        $pr = $r->getProperty($p);
        $pr->setAccessible(true);
        $v = $pr->getValue($c);
        echo $p, ' = ', is_array($v) ? 'array(' . count($v) . ')' : var_export($v, true), PHP_EOL;
        if (is_array($v)) {
            foreach ($v as $k => $item) {
                echo '   ', $k, ' => ', (is_string($item) ? substr($item, 0, 100) : gettype($item)), PHP_EOL;
            }
        }
    }
}