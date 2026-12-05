from rest_framework import serializers
from .models import (
    Attraction,
    DigitalArtifact,
    MuseumArtifact,
    SouvenirAsset,
    TeamMember,
    GovernorProfile,
)


def _abs_url(serializer, url):
    if not url:
        return None
    if str(url).startswith(('http://', 'https://', 'data:')):
        return url
    request = serializer.context.get('request')
    return request.build_absolute_uri(url) if request else url


class AttractionSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = Attraction
        fields = '__all__'

    def get_image(self, obj):
        return _abs_url(self, obj.image)


class MuseumArtifactSerializer(serializers.ModelSerializer):
    model_file_size = serializers.ReadOnlyField()
    model_file_extension = serializers.ReadOnlyField()
    display_image = serializers.SerializerMethodField()
    related_attraction_name = serializers.CharField(
        source='related_attraction.name', read_only=True, default=None
    )

    image = serializers.ImageField(use_url=True, required=False, allow_null=True)
    model_3d_file = serializers.FileField(use_url=True)

    class Meta:
        model = MuseumArtifact
        fields = '__all__'

    def get_display_image(self, obj):
        return _abs_url(self, obj.display_image)


class SouvenirAssetSerializer(serializers.ModelSerializer):
    file_size_kb = serializers.ReadOnlyField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    display_image = serializers.SerializerMethodField()

    image_file = serializers.ImageField(use_url=True, required=False, allow_null=True)

    class Meta:
        model = SouvenirAsset
        fields = '__all__'

    def get_display_image(self, obj):
        return _abs_url(self, obj.display_image)


class DigitalArtifactSerializer(serializers.ModelSerializer):
    final_image_src = serializers.SerializerMethodField()
    has_3d_model = serializers.ReadOnlyField()
    model_file_size = serializers.ReadOnlyField()
    model_file_extension = serializers.ReadOnlyField()

    image = serializers.ImageField(use_url=True, required=False, allow_null=True)
    model_3d_file = serializers.FileField(use_url=True, required=False, allow_null=True)

    class Meta:
        model = DigitalArtifact
        fields = '__all__'

    def get_final_image_src(self, obj):
        return _abs_url(self, obj.final_image_src)


class TeamMemberSerializer(serializers.ModelSerializer):
    final_photo = serializers.SerializerMethodField()

    class Meta:
        model = TeamMember
        fields = '__all__'

    def get_final_photo(self, obj):
        return _abs_url(self, obj.final_photo)


class GovernorProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = GovernorProfile
        fields = '__all__'
