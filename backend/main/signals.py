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
Image.MAX_IMAGE_PIXELS = 25_000_000
logger = logging.getLogger(__name__)


@receiver(pre_save, sender=ProductImage)
def generate_thumbnail(sender, instance, **kwargs):
    if not instance.image:
        return

    # Only regenerate thumbnail when the image is newly uploaded/changed or thumbnail is missing
    if getattr(instance.image, "_committed", True) and instance.thumbnail:
        return

    logger.info("Generating thumbnail for product %s", instance.product_id)

    instance.image.open("rb")
    if hasattr(instance.image, "seek"):
        instance.image.seek(0)
    raw_bytes = instance.image.read()
    # Rewind the stream so cloud storage backends (e.g. Cloudinary) upload the full file
    if hasattr(instance.image, "seek"):
        instance.image.seek(0)

    with Image.open(BytesIO(raw_bytes)) as image:
        has_alpha = image.mode in ("RGBA", "LA") or (
            image.mode == "P" and "transparency" in image.info
        )
        base_name = os.path.basename(instance.image.name)
        base, _ = os.path.splitext(base_name)
        if has_alpha:
            image = image.convert("RGBA")
            fmt = "PNG"
            thumb_name = f"{base}.png"
        else:
            image = image.convert("RGB")
            fmt = "JPEG"
            thumb_name = f"{base}.jpg"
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