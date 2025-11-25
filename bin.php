<?php
session_start();

/* ============================================================
   ADVANCED MARKDOWN PARSER (Parsedown Lite Embedded)
   ============================================================ */
class ParsedownLite {
    function text($text) {
        $text = htmlspecialchars($text, ENT_QUOTES, 'UTF-8');

        // Headings
        $text = preg_replace('/^###### (.*)$/m', '<h6>$1</h6>', $text);
        $text = preg_replace('/^##### (.*)$/m', '<h5>$1</h5>', $text);
        $text = preg_replace('/^#### (.*)$/m', '<h4>$1</h4>', $text);
        $text = preg_replace('/^### (.*)$/m', '<h3>$1</h3>', $text);
        $text = preg_replace('/^## (.*)$/m', '<h2>$1</h2>', $text);
        $text = preg_replace('/^# (.*)$/m', '<h1>$1</h1>', $text);

        // Bold / italic
        $text = preg_replace('/\*\*(.*?)\*\*/s', '<b>$1</b>', $text);
        $text = preg_replace('/\*(.*?)\*/s', '<i>$1</i>', $text);

        // Inline code
        $text = preg_replace('/`(.+?)`/', '<code>$1</code>', $text);
        // Code blocks
        $text = preg_replace('/```(.*?)```/s', '<pre><code>$1</code></pre>', $text);

        // Links
        $text = preg_replace('/\[(.*?)\]\((https?:\/\/.*?)\)/', '<a href="$2">$1</a>', $text);

        // Blockquote
        $text = preg_replace('/^> (.*)$/m', '<blockquote>$1</blockquote>', $text);

        // Lists
        $text = preg_replace('/^\- (.*)$/m', '<li>$1</li>', $text);
        $text = preg_replace('/(<li>.*<\/li>)/s', '<ul>$1</ul>', $text);

        // HR
        $text = preg_replace('/^\-\-\-$/m', '<hr>', $text);

        return nl2br($text);
    }
}

/* ============================================================
   LOAD DATABASE
   ============================================================ */
$DATA = "data.json";

if (!file_exists($DATA)) {
    file_put_contents($DATA, json_encode([
        "users" => [],
        "pastes" => []
    ], JSON_PRETTY_PRINT));
}

$db = json_decode(file_get_contents($DATA), true);

/* ============================================================
   SAVE FUNCTION
   ============================================================ */
function saveDB($db, $file) {
    file_put_contents($file, json_encode($db, JSON_PRETTY_PRINT));
}

/* ============================================================
   THEME
   ============================================================ */
function head($title = "CyberPaste") {
echo <<<HTML
<pre style="font-family: monospace; font-size:14px; color:hotpink;">
   ____      _                ____           _
  / ___|   _| |__   ___ _ __ |  _ \\ __ _  __| | ___
 | |  | | | | '_ \\ / _ \\ '_ \\| |_) / _` |/ _` |/ _ \\
 | |__| |_| | |_) |  __/ | | |  __/ (_| | (_| |  __/
  \\____\\__,_|_.__/ \\___|_| |_|_|   \\__,_|\\__,_|\\___|

  JSON-Based Minimalistic Pastebin
</pre>
<style> a{color:white;}
    body{background-color:black;
    color:white;}
</style>
HTML;
}

function menu() {
    echo "<div style='margin-bottom:10px; font-family:monospace; font-size:14px;'>";

    echo "<a href='?'>home</a> | 
          <a href='?page=feed'>feed</a> | 
          <a href='?page=search'>search</a> | 
          <a href='?page=users'>users</a> | ";

    if (isset($_SESSION['user'])) {
        $u = htmlspecialchars($_SESSION['user']);
        echo "<a href='?page=new'>new paste</a> | 
              <a href='?page=profile&user=$u'>profile</a> | 
              🧸 <b>$u</b> | 
              <a href='?page=logout'>logout</a>";
    } else {
        echo "<a href='?page=login'>login</a> | 
              <a href='?page=register'>register</a>";
    }

    echo "</div><hr style='border: 0; border-top: 1px dashed hotpink;'>";
}


/* ============================================================
   ROUTES
   ============================================================ */
$page = $_GET['page'] ?? "home";

/* ============================================================
   HOME
   ============================================================ */
if ($page === "home") {
    head("Home");
    menu();
    echo "<pre>welcome to cyberpaste.\nmarkdown + tags + private + likes + profiles\n
    ///operator//////////////////////////////////////,
    //&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//
    //  [ vee - owner     &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //
    //  [ email - vee@child.pizza] &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //
    //  [&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //
    //  [&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;BQ84r2TbaFwctH5sK7SJ1weTJG2qQRF ]&nbsp;&nbsp; //
    //&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//
    ///donate////////////////////////////////////////,
    //&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//
    //  [ darkpassenger ] [ alien ] [ Atlantis ] &nbsp;&nbsp; //
    //  [ diego ] [ kb ] [ ninja ] [ DruG ]      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //
    //&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//
    ///////////////////////////////////////////////// </pre>";
    exit;
}

/* ============================================================
   REGISTER
   ============================================================ */
if ($page === "register") {
    head("Register");
    menu();

    if ($_POST) {
        $u = trim($_POST['username']);
        $p = $_POST['password'];

        if ($u === "" || $p === "") {
            echo "<pre>all fields required.</pre>";
        } elseif (isset($db['users'][$u])) {
            echo "<pre>username already exists.</pre>";
        } else {
            $db['users'][$u] = [
                "pass" => password_hash($p, PASSWORD_DEFAULT),
                "joined" => time()
            ];
            saveDB($db, $DATA);
            echo "<pre>registered! <a href='?page=login'>login</a></pre>";
        }
    }

echo <<<HTML
<form method="post"><pre>
username: <input name="username">
password: <input name="password" type="password">
<input type="submit" value="Register">
</pre></form>
HTML;
exit;
}

/* ============================================================
   LOGIN
   ============================================================ */
if ($page === "login") {
    head("Login");
    menu();

    if ($_POST) {
        $u = $_POST['username'];
        $p = $_POST['password'];

        if (isset($db['users'][$u]) && password_verify($p, $db['users'][$u]['pass'])) {
            $_SESSION['user'] = $u;
            echo "<pre>login oki! <a href='?'>continue</a></pre>";
        } else {
            echo "<pre>invalid credentials</pre>";
        }
    }

echo <<<HTML
<form method="post"><pre>
username: <input name="username">
password: <input name="password" type="password">
<input type="submit" value="Login">
</pre></form>
HTML;
exit;
}

/* ============================================================
   LOGOUT
   ============================================================ */
if ($page === "logout") {
    session_destroy();
    header("Location: ?");
    exit;
}

/* ============================================================
   NEW PASTE
   ============================================================ */
if ($page === "new") {
    if (!isset($_SESSION['user'])) die("<pre>login required.</pre>");

    head("New Paste");
    menu();

    if ($_POST) {

        $id = uniqid("p_");
        $db['pastes'][$id] = [
            "user" => $_SESSION['user'],
            "title" => $_POST['title'],
            "content" => $_POST['content'],
            "tags" => array_filter(array_map("trim", explode(",", $_POST['tags']))),
            "private" => isset($_POST['private']),
            "likes" => 0,
            "liked_by" => [],
            "time" => time()
        ];

        saveDB($db, $DATA);
        echo "<pre>created! <a href='?page=view&id=$id'>view</a></pre>";
    }

echo <<<HTML
<form method="post"><pre>
title: <input name="title" style="width:300px;">

tags (comma separated):  
<input name="tags" style="width:300px;">

private? <input type="checkbox" name="private">

text:
<textarea name="content" rows="10" cols="60"></textarea>

<input type="submit" value="Publish">
</pre></form>
HTML;
exit;
}

/* ============================================================
   VIEW PASTE
   ============================================================ */
if ($page === "view") {
    $id = $_GET['id'] ?? "";

    if (!isset($db['pastes'][$id]))
        die("<pre>404 not found.</pre>");

    $p = $db['pastes'][$id];

    // private paste check
    if ($p['private'] && (!isset($_SESSION['user']) || $_SESSION['user'] !== $p['user'])) {
        die("<pre style=''>this paste is private.</pre>");
    }

    $md = new ParsedownLite();
    $render = $md->text($p['content']);

    head($p['title']);
    menu();

    echo "<div style='font-family: monospace; font-size: 15px;'>";

echo "
<b style='color:hotpink;'> &nbsp; > {$p['title']} </b>
: <a style='color:white;' href='?page=profile&user={$p['user']}'>{$p['user']}</a>&nbsp;&nbsp; 
<sub style='background-color:hotpink;'>&nbsp;" . implode(", ", $p['tags']) . "&nbsp;</sub>
<b> <a style='color:red;' href='?page=like&id=$id'>[♥ x {$p['likes']}]</a></b><br>
";

if (isset($_SESSION['user']) && $_SESSION['user'] === $p['user']) {
    echo "<a href='?page=edit&id=$id'>[ edit ]</a> ";
    echo "<a href='?page=delete&id=$id' onclick='return confirm(\"Delete?\")'>[ delete ]</a>";
}

echo "<hr style='border: 0; border-top: 1px dashed hotpink;'>$render</div>";
exit;
}

/* ============================================================
   LIKE HANDLER
   ============================================================ */
if ($page === "like") {
    if (!isset($_SESSION['user'])) die("<pre>login required.</pre>");
    $id = $_GET['id'];

    $p = &$db['pastes'][$id];
    $u = $_SESSION['user'];

    if (!in_array($u, $p['liked_by'])) {
        $p['liked_by'][] = $u;
        $p['likes']++;
        saveDB($db, $DATA);
    }

    header("Location: ?page=view&id=$id");
    exit;
}
/* ============================================================
   EDIT PASTE
   ============================================================ */
if ($page === "edit") {
    $id = $_GET['id'];

    if (!isset($db['pastes'][$id])) die("<pre>not found.</pre>");
    if ($_SESSION['user'] !== $db['pastes'][$id]['user']) die("<pre>no permission.</pre>");

    $p = &$db['pastes'][$id];

    head("Edit: {$p['title']}");
    menu();

    if ($_POST) {
        $p['title'] = $_POST['title'];
        $p['content'] = $_POST['content'];
        $p['tags'] = array_filter(array_map("trim", explode(",", $_POST['tags'])));
        $p['private'] = isset($_POST['private']);
        saveDB($db, $DATA);
        echo "<pre>updated! <a href='?page=view&id=$id'>view</a></pre>";
    }

    $tags_str = implode(",", $p['tags']);
    $checked = $p['private'] ? "checked" : "";

echo <<<HTML
<form method="post"><pre>
title: <input name="title" value="{$p['title']}" style="width:300px;">

tags:
<input name="tags" style="width:300px;" value="{$tags_str}">

private? <input type="checkbox" name="private" {$checked}>

content:
<textarea name="content" rows="15" cols="70">{$p['content']}</textarea>

<input type="submit" value="Save">
</pre></form>
HTML;
exit;
}
/* ============================================================
   DELETE
   ============================================================ */
if ($page === "delete") {
    $id = $_GET['id'];

    if (!isset($db['pastes'][$id])) die("<pre>not found.</pre>");
    if ($_SESSION['user'] !== $db['pastes'][$id]['user']) die("<pre>no permission.</pre>");

    unset($db['pastes'][$id]);
    saveDB($db, $DATA);

    echo "<pre>🗑 deleted! <a href='?'>home</a></pre>";
    exit;
}

/* ============================================================
   PAGINATED FEED
   ============================================================ */
if ($page === "feed") {
    head("Feed");
    menu();

    $per = 10;  // items per page
    $list = array_reverse($db['pastes'], true);

    $pageN = $_GET['p'] ?? 1;
    $skip = ($pageN - 1) * $per;

    $slice = array_slice($list, $skip, $per, true);

    foreach ($slice as $id => $p) {
        echo "<pre>#### <a href='?page=view&id=$id'>{$p['title']}</a> - <i style='color:white;'> {$p['user']}</i> <b style='color:red;'>[ ♥ x {$p['likes']} ]</b> &nbsp;".date("[H:i:s] **d-m-Y** ", $p['time'])."</pre>";
    }

    echo "<hr style='border: 0; border-top: 1px dashed hotpink;'><pre>";
    echo "<a style='color:white;' href='?page=feed&p=".($pageN-1)."'>< prev</a> | ";
    echo "<a style='color:white;' href='?page=feed&p=".($pageN+1)."'>next ></a>";
    echo "</pre>";

    exit;
}

/* ============================================================
   SEARCH
   ============================================================ */
if ($page === "search") {
    head("Search");
    menu();

    echo <<<HTML
<form method="get"><pre>
<input type="hidden" name="page" value="search">
search: <input name="q" style="width:200px; background-color:black; color:white;border: 0;">
<input type="submit" value="Go">
</pre></form><hr style='border: 0; border-top: 1px dashed hotpink;'>
HTML;

    if (isset($_GET['q'])) {
        $q = strtolower($_GET['q']);

        foreach ($db['pastes'] as $id => $p) {
            if (
                strpos(strtolower($p['title']), $q) !== false ||
                strpos(strtolower($p['content']), $q) !== false ||
                strpos(strtolower($p['user']), $q) !== false
            ) {
                echo "<pre>- <a href='?page=view&id=$id'>{$p['title']}</a> by {$p['user']}</pre>";
            }
        }
    }

    exit;
}

/* ============================================================
   USER DIRECTORY
   ============================================================ */
if ($page === "users") {
    head("Users");
    menu();

    foreach ($db['users'] as $u => $x) {
        echo "<pre>- <a href='?page=profile&user=$u'>$u</a> (joined ".date("Y-m-d",$x['joined']).")</pre>";
    }
    exit;
}

/* ============================================================
   USER PROFILE
   ============================================================ */
if ($page === "profile") {
    $u = $_GET['user'];

    if (!isset($db['users'][$u])) die("<pre>user not found.</pre>");

    head("Profile: $u");
    menu();

    echo "<pre>user: $u
joined: ".date("Y-m-d",$db['users'][$u]['joined'])."
<p style='color:hotpink;'>------------------------------------</p></pre>";

    foreach ($db['pastes'] as $id => $p) {
        if ($p['user'] === $u) {
            echo "<pre>- <a href='?page=view&id=$id'>{$p['title']}</a>  ({$p['likes']} ♥)</pre>";
        }
    }

    exit;
}

?>
