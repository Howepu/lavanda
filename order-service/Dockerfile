# ── order-service ──────────────────────────────────────────────
# Сборка: mvn clean package -pl order-service -am -DskipTests
# ───────────────────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S lavanda && adduser -S lavanda -G lavanda
COPY target/order-service-0.0.1-SNAPSHOT.jar app.jar
RUN mkdir -p /app/logs && chown -R lavanda:lavanda /app

USER lavanda
EXPOSE 8081

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=40s \
  CMD wget -qO- http://localhost:8081/order-service/actuator/health || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
