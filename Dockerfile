# F1 Fantasy - container image (unit 899373)
#
# Stage 1 builds the WAR exactly as `mvn package` does. Stage 2 runs it in
# Tomcat 10.1 on Java 17, deployed as ROOT so the app answers on "/".

# ---------- Stage 1: build ----------
FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /workspace

# Copy the POM first so the dependency download is cached until it changes.
COPY pom.xml ./
RUN mvn -B -DskipTests dependency:resolve

COPY src ./src
RUN mvn -B -DskipTests package

# ---------- Stage 2: run ----------
FROM tomcat:10.1-jdk17-temurin

# Tomcat's own sample applications are not part of this deployment.
RUN rm -rf /usr/local/tomcat/webapps/*

COPY --from=build /workspace/target/f1fantasy.war /usr/local/tomcat/webapps/ROOT.war
COPY docker/entrypoint.sh /usr/local/bin/f1fantasy-entrypoint.sh

# Git can check the script out with CRLF on Windows; a CRLF shebang breaks /bin/sh.
RUN sed -i 's/\r$//' /usr/local/bin/f1fantasy-entrypoint.sh \
    && chmod +x /usr/local/bin/f1fantasy-entrypoint.sh

# Tomcat listens on 8080 unless the platform provides a PORT variable.
EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/f1fantasy-entrypoint.sh"]
CMD ["catalina.sh", "run"]
