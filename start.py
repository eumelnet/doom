from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

root = Path(__file__).resolve().parent


class GameHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        name = path.split('?')[0]
        return str({
            '/': root / 'index.html',
            '/index.html': root / 'index.html',
            '/browser.js': root / 'browser.js',
            '/DOOM.WAD': root.parent / 'DOOM' / 'DOOM.WAD',
        }.get(name, root / 'missing'))


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8080), GameHandler) as server:
        print('DOOM: http://127.0.0.1:8080/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
