"""Public contact form API endpoint."""

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from . import serializers


class ContactMessageCreateView(APIView):
    """Store a customer inquiry so staff can review it in Django Admin."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "contact"

    def post(self, request):
        serializer = serializers.ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.save()
        return Response(
            {"ok": True, "id": message.id},
            status=status.HTTP_201_CREATED,
        )
