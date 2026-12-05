import logging
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db.models import Q
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
#  LOGIN (CASE-INSENSITIVE)  —  POST /api/auth/token/
# ─────────────────────────────────────────────────────────────────────────────
class CaseInsensitiveTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        raw_identifier = str(attrs.get(self.username_field, '')).strip().lower()
        if raw_identifier:
            matched_user = (
                User.objects.filter(
                    Q(username__iexact=raw_identifier) | Q(email__iexact=raw_identifier)
                )
                .order_by('id')
                .first()
            )
            attrs[self.username_field] = matched_user.username if matched_user else raw_identifier

        data = super().validate(attrs)
        data['email'] = (self.user.email or self.user.username).strip().lower()
        data['user_id'] = self.user.id
        return data


class CaseInsensitiveTokenObtainPairView(TokenObtainPairView):
    serializer_class = CaseInsensitiveTokenObtainPairSerializer


# ─────────────────────────────────────────────────────────────────────────────
#  REGISTER  —  POST /api/auth/register/
# ─────────────────────────────────────────────────────────────────────────────
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get('email', '')).strip().lower()
        password = str(request.data.get('password', ''))

        if not email or not password:
            return Response({'error': 'Email and password are required.'}, status=400)

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response({'error': 'Please enter a valid email address.'}, status=400)

        if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
            return Response({'error': 'An account with this email already exists.'}, status=400)

        try:
            validate_password(password)
        except DjangoValidationError as exc:
            return Response({'error': ' '.join(exc.messages)}, status=400)

        try:
            user = User.objects.create_user(username=email, email=email, password=password)
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'email': user.email,
                'user_id': user.id,
            }, status=201)
        except Exception as e:
            logger.error(f'[RegisterView] {e}', exc_info=True)
            return Response({'error': 'Registration failed.'}, status=500)


# ─────────────────────────────────────────────────────────────────────────────
#  TRIPS  —  GET / POST /api/auth/save-trip/
#            DELETE /api/auth/save-trip/<pk>/
# ─────────────────────────────────────────────────────────────────────────────
class SaveTripView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from .models import UserSavedTrip
        trips = UserSavedTrip.objects.filter(user=request.user)
        data = [{
            'id': t.id,
            'transport_mode': t.transport_mode,
            'total_co2': float(t.total_co2),
            'route_data': t.route_data,
            'created_at': t.created_at.isoformat(),
        } for t in trips]
        logger.info(f'[SaveTripView.get] {request.user} -> {len(data)} trips')
        return Response(data)

    def post(self, request):
        from .models import UserSavedTrip
        logger.info(f'[SaveTripView.post] user={request.user}')
        transport_mode = str(request.data.get('transport_mode', 'ebus') or 'ebus').strip()[:20]
        try:
            total_co2 = max(0.0, float(request.data.get('total_co2', 0) or 0))
        except (TypeError, ValueError):
            total_co2 = 0.0
        route_data = request.data.get('route_data', [])
        if not isinstance(route_data, list):
            return Response({'error': 'route_data must be a list of stop names.'}, status=400)

        try:
            trip = UserSavedTrip.objects.create(
                user=request.user,
                transport_mode=transport_mode,
                total_co2=round(total_co2, 2),
                route_data=route_data,
            )
            return Response({
                'message': 'Trip saved!',
                'trip_id': trip.id,
                'transport_mode': trip.transport_mode,
                'total_co2': float(trip.total_co2),
            }, status=201)
        except Exception as e:
            logger.error(f'[SaveTripView.post] {e}', exc_info=True)
            return Response({'error': 'Could not save trip.'}, status=500)


class DeleteTripView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        from .models import UserSavedTrip
        try:
            trip = UserSavedTrip.objects.get(pk=pk, user=request.user)
            trip.delete()
            return Response({'message': 'Trip deleted.'})
        except UserSavedTrip.DoesNotExist:
            return Response({'error': 'Trip not found or not yours.'}, status=404)
        except Exception as e:
            logger.error(f'[DeleteTripView] {e}', exc_info=True)
            return Response({'error': 'Could not delete trip.'}, status=500)


# ─────────────────────────────────────────────────────────────────────────────
#  SOUVENIRS  —  GET / POST /api/auth/souvenirs/
#               DELETE /api/auth/souvenirs/<pk>/
# ─────────────────────────────────────────────────────────────────────────────
class SouvenirView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from .models import UserSavedSouvenir
        souvenirs = UserSavedSouvenir.objects.filter(user=request.user)
        data = [{
            'id': s.id,
            'image_data': s.image_data,
            'caption': s.caption,
            'created_at': s.created_at.isoformat(),
        } for s in souvenirs]
        logger.info(f'[SouvenirView.get] {request.user} -> {len(data)} souvenirs')
        return Response(data)

    def post(self, request):
        from .models import UserSavedSouvenir
        image_data = str(request.data.get('image_data', ''))
        caption = str(request.data.get('caption', ''))[:120]
        if not image_data or not image_data.startswith('data:image/'):
            return Response({'error': 'Valid image_data is required.'}, status=400)
        try:
            souvenir = UserSavedSouvenir.objects.create(
                user=request.user,
                image_data=image_data,
                caption=caption,
            )
            return Response({'message': 'Souvenir saved!', 'souvenir_id': souvenir.id}, status=201)
        except Exception as e:
            logger.error(f'[SouvenirView.post] {e}', exc_info=True)
            return Response({'error': 'Could not save souvenir.'}, status=500)


class DeleteSouvenirView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        from .models import UserSavedSouvenir
        try:
            s = UserSavedSouvenir.objects.get(pk=pk, user=request.user)
            s.delete()
            return Response({'message': 'Souvenir deleted.'})
        except UserSavedSouvenir.DoesNotExist:
            return Response({'error': 'Souvenir not found or not yours.'}, status=404)
        except Exception as e:
            logger.error(f'[DeleteSouvenirView] {e}', exc_info=True)
            return Response({'error': 'Could not delete souvenir.'}, status=500)
