import os
import django
import urllib.request
from decimal import Decimal
from django.core.files.base import ContentFile
from django.utils.text import slugify

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from main import models

# 1. Setup / Clean Tags
tags_data = [
    ("Electronics", "electronics", "Premium gadgets, audio, and personal devices"),
    ("Fashion", "fashion", "Stylish clothing, backpacks, and urban apparel"),
    ("Books", "books", "Programming, tech architecture, and best-selling books"),
    ("Home & Living", "home-living", "Modern lifestyle, desk accessories, and homeware"),
    ("Footwear", "footwear", "Premium sneakers and comfortable footwear"),
]

tags_map = {}
for name, slug, desc in tags_data:
    tag, created = models.ProductTag.objects.get_or_create(
        slug=slug,
        defaults={"name": name, "description": desc, "active": True}
    )
    if not created and (tag.name != name or not tag.slug):
        tag.name = name
        tag.slug = slug
        tag.description = desc
        tag.active = True
        tag.save()
    tags_map[slug] = tag
    print(f"Tag ready: {tag.name} ({tag.slug})")

# Also fix legacy tags without slugs
for old_tag in models.ProductTag.objects.filter(slug=""):
    old_tag.slug = slugify(old_tag.name)
    old_tag.save()
    print(f"Fixed legacy tag slug: {old_tag.name} -> {old_tag.slug}")

# 2. Products Data with Unsplash URLs
products_data = [
    {
        "name": "Wireless Noise-Canceling Headphones",
        "slug": "wireless-noise-canceling-headphones",
        "price": Decimal("149.99"),
        "description": "High-fidelity audio with active noise cancellation, 30-hour battery life, and ultra-soft memory foam earcups for all-day comfort.",
        "tag": "electronics",
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
        "image_name": "headphones-premium.jpg"
    },
    {
        "name": "Minimalist Urban Leather Backpack",
        "slug": "minimalist-leather-backpack",
        "price": Decimal("89.50"),
        "description": "Handcrafted water-resistant leather backpack featuring a padded 15-inch laptop compartment, hidden security pockets, and breathable back padding.",
        "tag": "fashion",
        "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80",
        "image_name": "leather-backpack.jpg"
    },
    {
        "name": "Smart Fitness Watch Ultra",
        "slug": "smart-fitness-watch-ultra",
        "price": Decimal("199.00"),
        "description": "Advanced health tracking smartwatch with AMOLED always-on display, optical heart rate sensor, GPS navigation, and 50m water resistance.",
        "tag": "electronics",
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80",
        "image_name": "smartwatch-ultra.jpg"
    },
    {
        "name": "Mechanical RGB Gaming Keyboard",
        "slug": "mechanical-rgb-gaming-keyboard",
        "price": Decimal("119.00"),
        "description": "Customizable mechanical switches with per-key RGB backlighting, aircraft-grade aluminum frame, and detachable braided USB-C cable.",
        "tag": "electronics",
        "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80",
        "image_name": "mechanical-keyboard.jpg"
    },
    {
        "name": "Classic Vintage Denim Jacket",
        "slug": "classic-vintage-denim-jacket",
        "price": Decimal("68.00"),
        "description": "Timeless 100% cotton washed denim jacket with antique brass button hardware, twin chest pockets, and relaxed tailored fit.",
        "tag": "fashion",
        "image_url": "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80",
        "image_name": "denim-jacket.jpg"
    },
    {
        "name": "Ceramic Pour-Over Coffee Brewer Set",
        "slug": "ceramic-coffee-brewer-set",
        "price": Decimal("38.00"),
        "description": "Artisan matte ceramic dripper with 600ml heat-resistant borosilicate glass carafe for the ultimate barista-quality specialty brew at home.",
        "tag": "home-living",
        "image_url": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80",
        "image_name": "coffee-maker-ceramic.jpg"
    },
    {
        "name": "Urban Street Casual Sneakers",
        "slug": "urban-street-casual-sneakers",
        "price": Decimal("85.00"),
        "description": "Breathable knit upper with cushioned EVA shock-absorbing midsoles and textured rubber outsoles for versatile street style.",
        "tag": "footwear",
        "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80",
        "image_name": "urban-sneakers-red.jpg"
    },
    {
        "name": "Clean Architecture & Design Patterns",
        "slug": "clean-architecture-design-patterns",
        "price": Decimal("45.00"),
        "description": "The definitive guide to software craftsmanship, decoupling system components, domain-driven design, and writing testable maintainable code.",
        "tag": "books",
        "image_url": "https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?w=800&q=80",
        "image_name": "book-clean-arch.jpg"
    },
    {
        "name": "Ergonomic Aluminum Laptop Stand",
        "slug": "ergonomic-aluminum-laptop-stand",
        "price": Decimal("34.50"),
        "description": "Elevate your screen to eye level. Precision CNC-machined aluminum alloy with non-slip silicone pads and heat-dissipating airflow channels.",
        "tag": "home-living",
        "image_url": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&q=80",
        "image_name": "laptop-stand-aluminum.jpg"
    },
    {
        "name": "Minimalist Wireless Wooden Speaker",
        "slug": "minimalist-wireless-wooden-speaker",
        "price": Decimal("72.00"),
        "description": "Natural walnut wood casing delivering warm, rich acoustics with Bluetooth 5.2 connectivity and 12 hours of uninterrupted wireless playtime.",
        "tag": "electronics",
        "image_url": "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&q=80",
        "image_name": "wood-speaker.jpg"
    }
]

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

for item in products_data:
    product, created = models.Product.objects.get_or_create(
        slug=item["slug"],
        defaults={
            "name": item["name"],
            "description": item["description"],
            "price": item["price"],
            "active": True,
            "in_stock": True,
        }
    )
    if not created:
        product.name = item["name"]
        product.description = item["description"]
        product.price = item["price"]
        product.active = True
        product.in_stock = True
        product.save()

    # Link Tag
    tag_obj = tags_map.get(item["tag"])
    if tag_obj:
        product.tags.add(tag_obj)

    # Check if ProductImage already exists
    if not product.productimage_set.exists():
        try:
            print(f"Downloading image for '{item['name']}'...")
            req = urllib.request.Request(item["image_url"], headers=headers)
            with urllib.request.urlopen(req, timeout=10) as resp:
                img_data = resp.read()

            prod_img = models.ProductImage(product=product)
            prod_img.image.save(item["image_name"], ContentFile(img_data), save=True)
            print(f"  Saved image & thumbnail for '{item['name']}'")
        except Exception as e:
            print(f"  Error downloading image for {item['name']}: {e}")
    else:
        print(f"Product '{item['name']}' already has image.")

print("\n--- Summary of All Active Products in DB ---")
for p in models.Product.objects.active():
    t_names = [t.name for t in p.tags.all()]
    imgs = [i.image.url for i in p.productimage_set.all()]
    print(f"[{p.id}] {p.name} - ${p.price} | Tags: {t_names} | Img: {len(imgs)}")
