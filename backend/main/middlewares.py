from . import models

# --- Page 70: Basket Middleware ---
def basket_middleware(get_response):
    def middleware(request):
        if "basket_id" in request.session:
            basket_id = request.session["basket_id"]
            try:
                basket = models.Basket.objects.filter(id=basket_id).first()
                if not basket:
                    # Clean up orphaned session basket_id to prevent crashes
                    del request.session["basket_id"]
                request.basket = basket
            except Exception:
                request.basket = None
        else:
            request.basket = None

        response = get_response(request)
        return response

    return middleware
