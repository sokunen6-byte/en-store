# from django.apps import AppConfig


# class MainConfig(AppConfig):
#     default_auto_field = "django.db.models.BigAutoField"
#     name = "main"
    

# Cootinue 21/09/2026

from django.apps import AppConfig
class MainConfig(AppConfig):
    name = 'main'

    def ready(self):
        from . import signals
