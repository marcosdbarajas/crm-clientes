# Agentes inteligentes del CRM PyMEs (Vigía y Asesor). Solo Python: no instala dependencias externas.
FROM python:3.13-slim
# Los agentes no corren como root
RUN useradd --system --create-home agente
WORKDIR /app
COPY comun.py vigia.py asesor.py vigia.html asesor.html ./
ENV PYTHONUNBUFFERED=1
USER agente
EXPOSE 8093 8094
CMD ["python", "vigia.py"]
