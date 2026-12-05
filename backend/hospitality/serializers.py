from rest_framework import serializers
from .models import Hotel


class HotelSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = Hotel
        fields = '__all__'

    def get_image(self, obj):
        if not obj.image:
            return None
        if str(obj.image).startswith(('http://', 'https://', 'data:')):
            return obj.image
        request = self.context.get('request')
        return request.build_absolute_uri(obj.image) if request else obj.image
