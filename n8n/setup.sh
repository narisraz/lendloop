#!/bin/sh
# Loads the credentials and workflows into n8n before it starts.
# The secrets come from n8n/.env and are stored encrypted by n8n.
set -eu
umask 077
node -e '
const need = (name) => {
  if (!process.env[name]) throw new Error(`${name} is missing in n8n/.env`);
  return process.env[name];
};
const secret = (id, name, value) =>
  ({ id, name, type: "crypto", data: { hmacSecret: value } });
console.log(JSON.stringify([
  secret("lendloopFromConvex", "Convex to n8n secret", need("CONVEX_TO_N8N_SECRET")),
  secret("lendloopToConvex", "n8n to Convex secret", need("N8N_TO_CONVEX_SECRET")),
  { id: "lendloopSmtp", name: "LendLoop SMTP", type: "smtp", data: {
    host: "mailpit", port: 1025, secure: false, disableStartTls: true } },
]));' > /tmp/credentials.json
n8n import:credentials --input=/tmp/credentials.json
rm /tmp/credentials.json
n8n import:workflow --separate --input=/workflows
for id in lendloopErrors lendloopCallConvex lendloopNotify lendloopOverdue; do
  n8n publish:workflow --id="$id"
done
