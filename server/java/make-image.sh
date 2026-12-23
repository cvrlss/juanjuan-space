#!/bin/bash
# Build from Ubuntu's signed package index, without changing the host JDK or Docker daemon.
set -euo pipefail
cd "$(dirname "$0")"
base=$PWD
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cd "$work"
if [ "$#" -eq 2 ]; then
  cp "$1" "$2" .
else
  apt-get download openjdk-21-jdk-headless openjdk-21-jre-headless
fi
for pkg in *.deb; do dpkg-deb -x "$pkg" image; done
jdk=usr/lib/jvm/java-21-openjdk-amd64
cd image
# javac runs in a throwaway container as well. Only copy runtime dependencies.
for lib in /lib/x86_64-linux-gnu/{libc,libm,libdl,libpthread,librt,libz,libstdc++,libgcc_s}.so.* /lib64/ld-linux-x86-64.so.2; do
  if [ -f "$lib" ]; then cp -L --parents "$lib" .; fi
done
mkdir -p app tmp
chmod 1777 tmp
cp "$base/Run.java" app/
tar -cf - ./usr/lib/jvm ./etc/java-21-openjdk ./lib ./lib64 ./app ./tmp |
 docker import - juanjuan-jdk:build >/dev/null
container=$(docker create --network none --memory 352m --cpus 0.8 --cap-drop ALL --security-opt no-new-privileges --workdir /app juanjuan-jdk:build "/$jdk/bin/javac" -J-Xmx128m -J-XX:ActiveProcessorCount=1 -encoding UTF-8 Run.java)
docker start -a "$container"
test "$(docker inspect -f '{{.State.ExitCode}}' "$container")" = 0
docker cp "$container:/app/." app
docker rm "$container" >/dev/null
test -f app/Run.class
rm app/Run.java
tar -cf - ./usr/lib/jvm ./etc/java-21-openjdk ./lib ./lib64 ./app ./tmp |
 docker import --change "ENTRYPOINT [\"/$jdk/bin/java\",\"-XX:ActiveProcessorCount=1\",\"-XX:+UseSerialGC\",\"-XX:TieredStopAtLevel=1\",\"-Xms16m\",\"-Xmx192m\",\"-XX:MaxMetaspaceSize=96m\",\"-XX:ReservedCodeCacheSize=32m\",\"-XX:+DisableAttachMechanism\",\"-XX:-UsePerfData\",\"-Duser.home=/tmp\",\"-Dfile.encoding=UTF-8\",\"-Dstdout.encoding=UTF-8\",\"-Dstderr.encoding=UTF-8\",\"-cp\",\"/app\",\"Run\"]" - juanjuan-jdk:21
docker image rm juanjuan-jdk:build >/dev/null
