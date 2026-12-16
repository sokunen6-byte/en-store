# Cootinue 21/09/2026

from io import BytesIO
import logging
import os
from PIL import Image
from django.core.files.base import ContentFile
from django.db.models.signals import pre_save
from django.dispatch import receiver
from .models import ProductImage

THUMBNAIL_SIZE = (300, 300)
logger = logging.getLogger(__name__)


@receiver(pre_save, sender=ProductImage)
def generate_thumbnail(sender, instance, **kwargs):
    logger.info("Generating thumbnail for product %d", instance.product.id)
    image = Image.open(instance.image)
    has_alpha = image.mode in ("RGBA", "LA") or (
        image.mode == "P" and "transparency" in image.info
    )
    if has_alpha:
        image = image.convert("RGBA")
        fmt = "PNG"
        base, _ = os.path.splitext(instance.image.name)
        thumb_name = f"{base}.png"
    else:
        image = image.convert("RGB")
        fmt = "JPEG"
        thumb_name = instance.image.name
    image.thumbnail(THUMBNAIL_SIZE, Image.LANCZOS)
    temp_thumb = BytesIO()
    image.save(temp_thumb, fmt)
    temp_thumb.seek(0)
    # set save=False, otherwise it will run in an infinite loop
    instance.thumbnail.save(
        thumb_name,
        ContentFile(temp_thumb.read()),
        save=False,
    )
    temp_thumb.close()