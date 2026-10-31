#!/bin/bash
# iconiq v6.5 — end-to-end certificate flow test
set -e
B=http://localhost:8787
J=/tmp/cj.txt
rm -f $J
say(){ echo; echo "== $1 =="; }

say "register"
curl -s -m 8 -c $J -X POST $B/api/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Alex Creative","email":"alex@test.io","pass":"password123"}'

say "open checkout"
SID=$(curl -s -m 8 -b $J -c $J -X POST $B/api/checkout -H 'Content-Type: application/json' \
  -d '{"courseId":"social-kit"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["sid"])')
echo "sid=$SID"

say "confirm card (4242 -> ok)"
curl -s -m 8 -b $J -X POST $B/api/checkout/confirm -H 'Content-Type: application/json' \
  -d "{\"sid\":\"$SID\",\"card\":{\"name\":\"Alex Creative\",\"num\":\"4242 4242 4242 4242\",\"exp\":\"09/28\",\"cvc\":\"123\"}}"

say "verify OTP"
curl -s -m 8 -b $J -X POST $B/api/checkout/verify -H 'Content-Type: application/json' \
  -d "{\"sid\":\"$SID\",\"code\":\"424242\"}"

say "materials count (expect 6)"
curl -s -m 8 -b $J $B/api/materials/social-kit | python3 -c 'import sys,json;print(len(json.load(sys.stdin)["lessons"]),"lessons")'

say "cert BEFORE completion (expect 409)"
curl -s -m 8 -b $J -X POST $B/api/certificate/social-kit -H 'Content-Type: application/json' -d '{"name":"Alex Creative"}'

say "progress POST lessons 0..2"
for i in 0 1 2; do
  curl -s -m 8 -b $J -X POST $B/api/progress -H 'Content-Type: application/json' \
    -d "{\"courseId\":\"social-kit\",\"lessonId\":$i}" | python3 -c 'import sys,json;d=json.load(sys.stdin);print("done:",d["done"],"complete:",d["complete"])'
done

say "bad lesson id (expect 400)"
curl -s -m 8 -b $J -X POST $B/api/progress -H 'Content-Type: application/json' -d '{"courseId":"social-kit","lessonId":99}'

say "undo lesson 2, redo"
curl -s -m 8 -b $J -X POST $B/api/progress -H 'Content-Type: application/json' \
  -d '{"courseId":"social-kit","lessonId":2,"on":false}' | python3 -c 'import sys,json;print("done:",json.load(sys.stdin)["done"])'
curl -s -m 8 -b $J -X POST $B/api/progress -H 'Content-Type: application/json' \
  -d '{"courseId":"social-kit","lessonId":2}' > /dev/null

say "complete lessons 3..5 -> complete:true"
for i in 3 4 5; do
  curl -s -m 8 -b $J -X POST $B/api/progress -H 'Content-Type: application/json' \
    -d "{\"courseId\":\"social-kit\",\"lessonId\":$i}" | python3 -c 'import sys,json;d=json.load(sys.stdin);print("done:",d["done"],"complete:",d["complete"],"cert:",bool(d["cert"]))'
done

say "issue certificate"
CERT=$(curl -s -m 8 -b $J -X POST $B/api/certificate/social-kit -H 'Content-Type: application/json' -d '{"name":"Alex Creative"}')
echo "$CERT"
CID=$(echo "$CERT" | python3 -c 'import sys,json;print(json.load(sys.stdin)["cert"]["certId"])')

say "issue again (idempotent, same id + frozen name)"
curl -s -m 8 -b $J -X POST $B/api/certificate/social-kit -H 'Content-Type: application/json' -d '{"name":"Someone Else"}' \
  | python3 -c 'import sys,json;c=json.load(sys.stdin)["cert"];print("id:",c["certId"],"| name:",c["name"])'

say "list certificates"
curl -s -m 8 -b $J $B/api/certificates

say "public verify (NO cookie) — expect valid"
curl -s -m 8 $B/api/certificates/verify/$CID

say "public verify of bogus ID — expect valid:false"
curl -s -m 8 $B/api/certificates/verify/ICQ-CERT-ZZZZ-ZZZZ

say "progress GET for unpurchased course (expect 403)"
curl -s -m 8 -b $J $B/api/progress/gd-master

say "progress without session (expect 401)"
curl -s -m 8 $B/api/progress/social-kit

say "client page serves v6.5"
curl -s -m 8 $B/ | rg -o 'v6\.5 • CREATIVE STUDIO' | head -1

echo; echo "ALL DONE"
