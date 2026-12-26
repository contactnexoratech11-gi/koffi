// Serveur SMTP factice pour les tests : accepte tout, n'envoie rien, expose les messages sur http://127.0.0.1:2526
import http from "node:http";
import net from "node:net";

const mails = [];
net.createServer((socket) => {
  let data = null;
  let buffer = "";
  socket.write("220 sink\r\n");
  socket.on("error", () => {});
  socket.on("data", (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (data) {
        if (line !== ".") { data.push(line); continue; }
        mails.push(data.join("\n"));
        data = null;
        socket.write("250 ok\r\n");
      } else if (/^DATA/i.test(line)) { data = []; socket.write("354 go\r\n"); }
      else if (/^QUIT/i.test(line)) socket.end("221 bye\r\n");
      else socket.write("250 ok\r\n");
    }
  });
}).listen(2525, "127.0.0.1");
http.createServer((_, res) => res.setHeader("Content-Type", "application/json").end(JSON.stringify(mails))).listen(2526, "127.0.0.1");
console.log("SMTP factice prêt");
