from collections import Counter
import csv
import os.path
from django.core.files.images import ImageFile
from django.core.management.base import BaseCommand
from django.template.defaultfilters import slugify
from main import models

class Command(BaseCommand):
    help = "Import products in BookTime"

    # Define the arguments users must pass in the terminal
    def add_arguments(self, parser):
        parser.add_argument("csvfile", type=open) # ផ្លូវទៅឯកសារ CSV
        parser.add_argument("image_basedir", type=str) # ថតរូបភាព

    def handle(self, *args, **options):
        self.stdout.write("Importing products")
        c = Counter() # តាមដានស្ថិតិ (Keep track of stats)
        reader = csv.DictReader(options["csvfile"])
        
        for row in reader:
            # ១. បង្កើត/ធ្វើបច្ចុប្បន្នភាពផលិតផល (Create/update product)
            product, created = models.Product.objects.get_or_create(
                name=row["name"], 
                price=row["price"]
            )
            product.description = row["description"]
            product.slug = slugify(row["name"])
            
            # ២. ដំណើរការស្លាក (ManyToMany) (Process Tags)
            for import_tag in row["tags"].split("|"):
                tag, tag_created = models.ProductTag.objects.get_or_create(name=import_tag.strip())
                product.tags.add(tag)
                c.update(["tags", "tags_created" if tag_created else None])
            
            # ៣. បន្ថែមរូបភាពផលិតផល (Add product image from Page 84)
            with open(os.path.join(options["image_basedir"], row["image_filename"]), "rb") as f:
                image = models.ProductImage(
                    product=product,
                    image=ImageFile(f, name=row["image_filename"])
                )
                image.save()
                c["images"] += 1
            
            product.save()
            c["products"] += 1
            if created:
                c["products_created"] += 1

        # បោះពុម្ពសង្ខេប (Print the summary to the terminal)
        self.stdout.write(
            "Products processed=%d (created=%d)"
            % (c["products"], c["products_created"])
        )
        self.stdout.write(
            "Tags processed=%d (created=%d)"
            % (c["tags"], c["tags_created"])
        )
        self.stdout.write("Images processed=%d" % c["images"])
