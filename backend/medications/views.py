from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import DoseLog, Medication, Reminder
from .serializers import DoseLogSerializer, MedicationSerializer, ReminderSerializer


class MedicationViewSet(viewsets.ModelViewSet):
    serializer_class = MedicationSerializer

    def get_queryset(self):
        return Medication.objects.filter(user=self.request.user, is_deleted=False).prefetch_related('reminders')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=['is_deleted', 'updated_at'])


class DoseLogViewSet(viewsets.ModelViewSet):
    serializer_class = DoseLogSerializer

    def get_queryset(self):
        return DoseLog.objects.filter(medication__user=self.request.user)


@api_view(['POST'])
@transaction.atomic
def sync_push(request):
    """Upsert device data. Matches on (user, client_id); last write wins."""
    count = 0
    for m in request.data.get('medications', []):
        reminders = m.pop('reminders', [])
        logs = m.pop('logs', [])
        m.pop('id', None)
        existing = Medication.objects.filter(user=request.user, client_id=m.get('client_id')).first()
        ser = MedicationSerializer(existing, data=m, partial=bool(existing))
        ser.is_valid(raise_exception=True)
        med = ser.save(user=request.user)
        for r in reminders:
            r.pop('id', None)
            inst = Reminder.objects.filter(medication=med, client_id=r.get('client_id')).first()
            rs = ReminderSerializer(inst, data=r, partial=bool(inst))
            rs.is_valid(raise_exception=True)
            rs.save(medication=med)
        for l in logs:
            l.pop('id', None)
            inst = DoseLog.objects.filter(medication=med, client_id=l.get('client_id')).first()
            ls = DoseLogSerializer(inst, data=l, partial=bool(inst))
            ls.is_valid(raise_exception=True)
            ls.save(medication=med)
        count += 1
    return Response({'synced': count})


@api_view(['GET'])
def sync_pull(request):
    meds = Medication.objects.filter(user=request.user).prefetch_related('reminders')
    logs = DoseLog.objects.filter(medication__user=request.user)
    return Response({
        'medications': MedicationSerializer(meds, many=True).data,
        'logs': DoseLogSerializer(logs, many=True).data,
    })