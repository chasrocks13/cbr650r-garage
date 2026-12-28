"""Serves the app on this computer: python3 moto/serve.py [--port 8000] [--lan]

Without --lan nobody else can open it. --lan lets phones on the same Wi-Fi in. Private files are never served, with or without it."""
import argparse
import functools
import http.server
import pathlib
import posixpath
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
OPEN = {'', 'moto.html', 'moto.css', 'index.html', 'app.css', 'moto', 'js', 'lib', 'cars', 'data', 'model'}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

    def send_head(self):
        path = posixpath.normpath('/' + urllib.parse.unquote(urllib.parse.urlsplit(self.path).path))
        parts = [p for p in path.split('/') if p]
        real = pathlib.Path(self.translate_path(self.path)).resolve()
        if (parts[0] if parts else '') not in OPEN or any(p.startswith('.') for p in parts) or not real.is_relative_to(ROOT) or real.is_relative_to(ROOT / 'private'):
            self.send_error(404)
            return None
        if not parts:
            self.send_response(302)
            self.send_header('Location', '/moto.html')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--port', type=int, default=8000)
    a.add_argument('--lan', action='store_true')
    a = a.parse_args()
    server = http.server.ThreadingHTTPServer(('0.0.0.0' if a.lan else '127.0.0.1', a.port), functools.partial(Handler, directory=str(ROOT)))
    print(f'http://localhost:{a.port}' + ('   and http://THIS-COMPUTERS-IP:%d on your Wi-Fi' % a.port if a.lan else ''), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
