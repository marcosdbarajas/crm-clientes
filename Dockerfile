# Etapa 6 - Desplegar: imagen del CRM PyMEs.
# 1) Se compila con Maven en una imagen con JDK; 2) se ejecuta en una imagen liviana solo con JRE.
FROM maven:3.9.11-eclipse-temurin-21 AS construccion
WORKDIR /fuente
COPY pom.xml .
RUN mvn -B -ntp -q dependency:go-offline
COPY src src
# Las pruebas se ejecutan antes, en la etapa 4 (scripts/ejecucion-oficial.sh y CI)
RUN mvn -B -ntp -q package -DskipTests

FROM eclipse-temurin:21-jre
# La app no corre como root: si alguien la vulnera, no controla el contenedor
RUN useradd --system --create-home crm && mkdir -p /datos/logs && chown -R crm:crm /datos
WORKDIR /app
COPY --from=construccion /fuente/target/crm-pymes-1.0.0.jar crm-pymes.jar
ENV CRM_LOG_DIR=/datos/logs
# El registro de auditoría se guarda en un volumen: sobrevive aunque el contenedor se borre
VOLUME ["/datos"]
EXPOSE 8080
USER crm
CMD ["java", "-jar", "crm-pymes.jar", "8080"]
