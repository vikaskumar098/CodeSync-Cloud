FROM python:3.12-alpine

COPY run.sh /runner/run.sh
RUN sed -i 's/\r$//' /runner/run.sh && chmod 0555 /runner/run.sh && mkdir -p /tmp/work && chown 65534:65534 /tmp/work

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

USER 65534:65534
WORKDIR /tmp
ENTRYPOINT ["/bin/sh", "/runner/run.sh"]
