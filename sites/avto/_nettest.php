<?php
// временный тест: точный путь клиента + charset + user agent
$ctx = stream_context_create([
    'http' => [
        'timeout' => 8,
        'user_agent' => 'BACKLINKS_CLIENT PHP',
        'header' => "Accept-Charset: UTF-8\r\n",
    ],
]);
$user = '44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af';
$host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai';

foreach ([
    "http://dispenser.globalbacklinks.com/code.php?user={$user}&host={$host}&charset=UTF-8",
    "http://dispenser.globalbacklinks.com/code.php?user={$user}&host={$host}",
] as $url) {
    echo $url, PHP_EOL;
    $c = @file_get_contents($url, false, $ctx);
    echo '  => ', ($c === false ? 'FAILED' : 'OK, ' . strlen($c) . ' bytes, unserialize: ' . var_export(is_array(@unserialize($c)), true)), PHP_EOL;
    if ($c !== false) {
        echo '  ', substr($c, 0, 150), PHP_EOL;
    }
}