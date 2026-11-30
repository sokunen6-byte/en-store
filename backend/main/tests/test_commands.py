from io import StringIO
import tempfile
from django.conf import settings
from django.core.management import call_command
from django.test import TestCase, override_settings
from main import models

class TestImport(TestCase):
    @override_settings(MEDIA_ROOT=tempfile.gettempdir()) # ដាក់ឯកសារតេស្តដាច់ដោយឡែក (Use temporary dir for media during tests)
    def test_import_data(self):
        out = StringIO()
        args = [
            'main/fixtures/product-sample.csv', # CSV គំរូ (Sample CSV path)
            'main/fixtures/product-sampleimages/' # រូបភាពគំរូ (Sample images path)
        ]
        
        # Call the management command programmatically
        call_command('import_data', *args, stdout=out)
        
        # ផ្ទៀងផ្ទាត់លទ្ធផល (Verify console output)
        expected_out = (
            "Importing products\n"
            "Products processed=3 (created=3)\n"
            "Tags processed=6 (created=6)\n"
            "Images processed=3\n"
        )
        self.assertEqual(out.getvalue(), expected_out)
        
        # ផ្ទៀងផ្ទាត់មូលដ្ឋានទិន្នន័យ (Verify database changes)
        self.assertEqual(models.Product.objects.count(), 3)
        self.assertEqual(models.ProductTag.objects.count(), 6)
        self.assertEqual(models.ProductImage.objects.count(), 3)
