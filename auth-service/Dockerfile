# ── auth-service (multi-stage) ─────────────────────────────────
# Build: docker build -f auth-service/Dockerfile -t lavanda/auth-service .
# Контекст: корень репозитория.
# ───────────────────────────────────────────────────────────────
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /build

# Install parent pom to local repo first (non-recursive)
COPY pom.xml ./
RUN mvn install -N -B -q

# Copy auth-service and pre-fetch dependencies
COPY auth-service/pom.xml auth-service/
RUN mvn -f auth-service/pom.xml -B -q -DskipTests dependency:go-offline || true

# Copy source and build
COPY auth-service/src auth-service/src
COPY auth-service/src/main/resources auth-service/src/main/resources
RUN mvn -f auth-service/pom.xml -B -DskipTests clean package

# ─── Runtime ───────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S lavanda && adduser -S lavanda -G lavanda
COPY --from=builder /build/auth-service/target/auth-service-0.0.1-SNAPSHOT.jar app.jar
RUN chown lavanda:lavanda app.jar

USER lavanda
EXPOSE 8086

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=40s \
  CMD wget -qO- http://localhost:8086/auth-service/actuator/health || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
