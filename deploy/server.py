"""Static server for the built game on big-mac (tunnel route to 127.0.0.1:8101).

Answers byte ranges, which browsers need to loop and seek streamed music. Skips the
reverse-DNS lookup that stock http.server does on bind, which takes ~35 s on the host."""
import argparse
import functools
import http.server
import pathlib
import re
import shutil
import socketserver


class Server(http.server.ThreadingHTTPServer):
    def server_bind(self):
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 60
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".glb": "model/gltf-binary",
        ".webm": "audio/webm",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
    }
    span = None

    def send_head(self):
        self.span = None
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        path = pathlib.Path(self.translate_path(self.path))
        if not match or not any(match.groups()) or not path.is_file():
            return super().send_head()
        size, (first, last) = path.stat().st_size, match.groups()
        start = int(first) if first else max(0, size - int(last))
        end = min(int(last), size - 1) if first and last else size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        file = path.open("rb")
        file.seek(start)
        self.span = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self.span))
        self.end_headers()
        return file

    def copyfile(self, source, outputfile):
        try:
            if self.span is None:
                shutil.copyfileobj(source, outputfile)
                return
            left = self.span
            while left > 0 and (chunk := source.read(min(left, 65536))):
                outputfile.write(chunk)
                left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        # Baked light has to match the geometry in the script, so it is always revalidated.
        if self.path.startswith("/assets/"):
            cache = "public, max-age=31536000, immutable"
        elif self.path.startswith(("/audio/", "/tex/", "/models/")):
            cache = "public, max-age=3600"
        else:
            cache = "no-cache"
        self.send_header("Cache-Control", cache)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, *args):
        pass


parser = argparse.ArgumentParser()
parser.add_argument("--port", type=int, default=8101)
parser.add_argument("--bind", default="127.0.0.1")
parser.add_argument("--root", default=str(pathlib.Path(__file__).resolve().parent / "site"))
args = parser.parse_args()
Server((args.bind, args.port), functools.partial(Handler, directory=args.root)).serve_forever()
