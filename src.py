from http.server import BaseHTTPRequestHandler, HTTPServer
import urllib.parse
from mcrcon import MCRcon
import re
import datetime

IP = "127.0.0.1"
PASSWORD = "password"
ALLOWED_COMMANDS = ["leveledmobs","levelledmobs","say"]

ips = {}

class MyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Check the requested path
        
        path = urllib.parse.unquote(self.path).split("/")
        
        
        if self.path == "/":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type", "text/html")
            self.end_headers()

            with open("html/index.html", "rb") as f:
                self.wfile.write(f.read())
        elif path[1] == "script.js":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type", "application/javascript")
            self.end_headers()

            with open("html/script.js", "rb") as f:
                self.wfile.write(f.read())
        elif path[1] == "style.css":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type", "text/css")
            self.end_headers()

            with open("html/style.css", "rb") as f:
                self.wfile.write(f.read())

        elif path[1] == "run":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type", "text/plain")
            self.end_headers()

            client_ip = self.client_address[0]
            now = datetime.datetime.now()
            cooldown = datetime.timedelta(seconds=10)

# Initialize IP timestamp if not present
            if client_ip not in ips:
                ips[client_ip] = now - cooldown  # allow first request immediately

# Check if allowed to execute
            if ips[client_ip] < now:
                # Update next allowed time
                ips[client_ip] = now + cooldown

                execute_re = re.compile(r'^execute([a-zA-Z\s]+)run\s', re.IGNORECASE)
                command = re.sub(execute_re, "", path[2]).strip()

                command_name = command.split(" ")[0].lower()
                if command_name in ALLOWED_COMMANDS:
                    with MCRcon(IP, PASSWORD) as mc:
                        self.wfile.write(mc.command(command).encode())
                else:
                    self.wfile.write("Not Allowed".encode())
            else:
                self.wfile.write(f"Wait {ips[self.client_address[0]] - datetime.datetime.now()}".encode())


        elif path[1] == "getPlayers":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type", "text/plain")
            self.end_headers()
            with MCRcon(IP,PASSWORD) as mc:
                response = mc.command("list")

                # Remove the "There are X of a max Y players online: " prefix
                pattern = r"There are \d+ of a max of \d+ players online: "
                players = re.sub(pattern, "", response)

                # Return cleaned player list
                self.wfile.write(players.encode())
        elif path[1] == "file":
            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type","text/plain")
            self.end_headers()
            with open(f"./html/{path[2]}","rb") as file:
                self.wfile.write(file.read())
        else:
            self.send_response(404)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-type","text/plain")
            self.end_headers()

            self.wfile.write("Error".encode())
        



        print(path)

    

def run(server_class=HTTPServer, handler_class=MyHandler):
    server_address = ("0.0.0.0", 8000)
    httpd = server_class(server_address, handler_class)
    print("Server running on http://localhost:8000")
    httpd.serve_forever()

if __name__ == "__main__":
    run()
