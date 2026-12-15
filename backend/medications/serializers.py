from rest_framework import serializers

from .models import DoseLog, Medication, Reminder


class ReminderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reminder
        fields = ['id', 'client_id', 'time', 'repeat_days', 'is_active', 'updated_at']
        read_only_fields = ['id', 'updated_at']


class DoseLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoseLog
        fields = ['id', 'client_id', 'reminder_client_id', 'status', 'logged_at']
        read_only_fields = ['id']


class MedicationSerializer(serializers.ModelSerializer):
    reminders = ReminderSerializer(many=True, read_only=True)

    class Meta:
        model = Medication
        fields = [
            'id', 'client_id', 'name', 'dosage', 'food_timing', 'times_per_day',
            'quantity', 'refill_at', 'type', 'time_slots', 'start_date', 'end_date',
            'notes', 'doctor_name', 'created_at', 'updated_at', 'is_deleted', 'reminders',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']