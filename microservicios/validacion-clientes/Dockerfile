# Microservicio validacion-clientes: se compila con el JDK y corre en una imagen liviana solo con JRE.
FROM eclipse-temurin:21-jdk AS construccion
WORKDIR /fuente
COPY src src
RUN javac --release 21 -d clases src/*.java && jar --create --file servicio.jar --main-class ServicioValidacion -C clases .

FROM eclipse-temurin:21-jre
RUN useradd --system servicio
WORKDIR /app
COPY --from=construccion /fuente/servicio.jar servicio.jar
EXPOSE 8091
USER servicio
CMD ["java", "-Xmx128m", "-jar", "servicio.jar"]
