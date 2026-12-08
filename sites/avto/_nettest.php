<?php
// временный тест сети для php-fpm
$ctx = stream_context_create(['http' => ['timeout' => 8]]);
$user = '44021b5e7e3fe0f5dcab2f99110b12bacb6f633c6f1d4fcb464ceb50d28d27af';
$host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai';
$url = "http://dispenser.globalbacklinks.com/code.php?user={$user}&host={$host}";
echo $url, PHP_EOL;
$resp = @file_get_contents($url, false, $ctx);
if ($resp === false) {
    echo "FETCH FAILED", PHP_EOL;
    foreach ($http_response_header ?? [] as $h) { echo $h, PHP_EOL; }
} else {
    echo 'OK, длина: ', strlen($resp), PHP_EOL;
    echo substr($resp, 0, 500), PHP_EOL;
}