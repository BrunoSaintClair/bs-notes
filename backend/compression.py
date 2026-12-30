"""Compressão do JS e do CSS gerados pelo Vite."""
from starlette.datastructures import Headers
from starlette.middleware.gzip import GZipMiddleware
from starlette.types import Receive, Scope, Send


class AssetsGZipMiddleware(GZipMiddleware):
    """Comprime só o JS e o CSS de /assets/. A API fica de fora: as respostas dela misturam
    dados privados com texto de quem pede, e comprimi-las facilitaria ataques como o BREACH."""

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if (
            scope["type"] == "http"
            and scope["path"].startswith("/assets/")
            and scope["path"].endswith((".js", ".mjs", ".css"))
            # Um trecho do arquivo (Range) se refere aos bytes originais
            and "range" not in Headers(scope=scope)
        ):
            await super().__call__(scope, receive, send)
        else:
            await self.app(scope, receive, send)
