<?php

function save_link_to_json($url) {
    $file = "links.json";

    // Create file if not exists
    if (!file_exists($file)) {
        file_put_contents($file, json_encode([], JSON_PRETTY_PRINT));
    }

    // Load existing links
    $data = json_decode(file_get_contents($file), true);

    if (!is_array($data)) $data = [];

    // Add new link if not duplicate
    if (!in_array($url, $data)) {
        $data[] = $url;
        file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT));
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
        die("Upload error: " . htmlspecialchars($_FILES['file']['error']));
    }

    $filename = $_FILES['file']['name'];
    $filedata = file_get_contents($_FILES['file']['tmp_name']);
    $boundary = "-----catbox" . md5(uniqid());

    // Build multipart body
    $body = "";
    $body .= "--$boundary\r\n";
    $body .= "Content-Disposition: form-data; name=\"reqtype\"\r\n\r\n";
    $body .= "fileupload\r\n";

    $body .= "--$boundary\r\n";
    $body .= "Content-Disposition: form-data; name=\"fileToUpload\"; filename=\"" . addslashes($filename) . "\"\r\n";
    $body .= "Content-Type: application/octet-stream\r\n\r\n";
    $body .= $filedata . "\r\n";

    $body .= "--$boundary--\r\n";

    // Build HTTP request
    $request = "POST /user/api.php HTTP/1.1\r\n";
    $request .= "Host: catbox.moe\r\n";
    $request .= "User-Agent: PHP-RAW-UPLOADER\r\n";
    $request .= "Content-Type: multipart/form-data; boundary=$boundary\r\n";
    $request .= "Content-Length: " . strlen($body) . "\r\n";
    $request .= "Connection: close\r\n\r\n";
    $request .= $body;

    // Open SSL socket
    $fp = @stream_socket_client(
        "ssl://catbox.moe:443",
        $errno, $errstr,
        60,
        STREAM_CLIENT_CONNECT,
        stream_context_create([
            "ssl" => [
                "verify_peer" => true,
                "verify_peer_name" => true,
                "allow_self_signed" => false
            ]
        ])
    );

    if (!$fp) {
        die("Socket error: $errstr ($errno)");
    }

    fwrite($fp, $request);

    $response = "";
    while (!feof($fp)) {
        $response .= fgets($fp, 4096);
    }
    fclose($fp);

    // Extract body
    $parts = explode("\r\n\r\n", $response, 2);
    $body = trim($parts[1]);

    if (preg_match('/^https?:\/\/.+/i', $body)) {

        // ⭐ Save link to JSON
        save_link_to_json($body);

        echo "<b>Uploaded:</b><br>";
        echo '<a href="' . htmlspecialchars($body) . '" target="_blank">' . htmlspecialchars($body) . '</a>';

    } else {
        echo "<b>Catbox error:</b><br><pre>" . htmlspecialchars($body) . "</pre>";
    }

    exit;
}

?>
<!doctype html>
<html>
<body>
<h2>Catbox File Upload (RAW SOCKET VERSION)</h2>
<form method="post" enctype="multipart/form-data">
  <input type="file" name="file" required>
  <button>Upload</button>
</form>
</body>
</html>
