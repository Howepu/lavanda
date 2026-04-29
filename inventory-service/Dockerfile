# ── inventory-service (multi-stage) ────────────────────────────
# Build: docker build -f inventory-service/Dockerfile -t lavanda/inventory-service .
# Контекст: корень репозитория (там, где лежит родительский pom.xml).
# ───────────────────────────────────────────────────────────────
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /build

# 1. Копируем родительский и все модульные pom-ы для кэша зависимостей
COPY pom.xml ./
COPY auth-service/pom.xml auth-service/
COPY bouquet-service/pom.xml bouquet-service/
COPY discount-service/pom.xml discount-service/
COPY employee-service/pom.xml employee-service/
COPY gateway-service/pom.xml gateway-service/
COPY inventory-service/pom.xml inventory-service/
COPY notification-service/pom.xml notification-service/
COPY order-service/pom.xml order-service/

# 2. Прогреваем зависимости (слой кэшируется, пока не меняются pom-ы)
RUN mvn -pl inventory-service -am -B -q -DskipTests dependency:go-offline || true

# 3. Копируем исходники нужного модуля и собираем fat-jar
COPY inventory-service/src inventory-service/src
RUN mvn -pl inventory-service -am -B -DskipTests clean package

# ─── Runtime ───────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S lavanda && adduser -S lavanda -G lavanda
COPY --from=builder /build/inventory-service/target/inventory-service-0.0.1-SNAPSHOT.jar app.jar
RUN chown lavanda:lavanda app.jar

USER lavanda
EXPOSE 8082

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=40s \
  CMD wget -qO- http://localhost:8082/inventory-service/actuator/health || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
