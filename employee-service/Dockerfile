# ── employee-service ───────────────────────────────────────────
# Сборка: mvn clean package -pl employee-service -am -DskipTests
# ───────────────────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S lavanda && adduser -S lavanda -G lavanda
COPY target/employee-service-0.0.1-SNAPSHOT.jar app.jar
RUN chown lavanda:lavanda app.jar

USER lavanda
EXPOSE 8083

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=40s \
  CMD wget -qO- http://localhost:8083/employee-service/actuator/health || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
