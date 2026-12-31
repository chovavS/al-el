#!/bin/sh
# Starts Tomcat on the port the hosting platform expects.
#
# Local Docker Compose uses 8080; Railway, Render and similar platforms inject
# PORT and refuse traffic to any other port, so the HTTP connector is rewritten
# before Tomcat starts. Everything else in server.xml is left untouched.

set -eu

PORT="${PORT:-8080}"

# Anything that is not a usable TCP port (empty, "0", "abc") falls back to 8080
# instead of leaving Tomcat on a random port that the platform cannot reach.
case "$PORT" in
    ''|*[!0-9]*) PORT=8080 ;;
esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
    PORT=8080
fi

SERVER_XML="${CATALINA_HOME:-/usr/local/tomcat}/conf/server.xml"

sed -i "s/<Connector port=\"8080\"/<Connector port=\"${PORT}\"/" "$SERVER_XML"

echo "F1 Fantasy: starting Tomcat on port ${PORT}"

exec "$@"
