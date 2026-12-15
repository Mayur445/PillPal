from django.conf import settings
from django.db import models


class Medication(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='medications')
    client_id = models.IntegerField(help_text='Local SQLite id on the device')
    name = models.CharField(max_length=200)
    dosage = models.CharField(max_length=100)
    food_timing = models.CharField(max_length=10, default='none')
    times_per_day = models.PositiveSmallIntegerField(default=1)
    quantity = models.IntegerField(default=0)
    refill_at = models.IntegerField(default=5)
    type = models.CharField(max_length=20, default='tablet')
    time_slots = models.CharField(max_length=100, default='morning')
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    doctor_name = models.CharField(max_length=200, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_deleted = models.BooleanField(default=False)  # soft delete for sync

    class Meta:
        unique_together = ('user', 'client_id')

    def __str__(self):
        return f'{self.name} ({self.user_id})'


class Reminder(models.Model):
    medication = models.ForeignKey(Medication, on_delete=models.CASCADE, related_name='reminders')
    client_id = models.IntegerField()
    time = models.CharField(max_length=10)
    repeat_days = models.CharField(max_length=40, default='mon,tue,wed,thu,fri,sat,sun')
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('medication', 'client_id')


class DoseLog(models.Model):
    STATUS = [('taken', 'taken'), ('skipped', 'skipped'), ('missed', 'missed')]
    medication = models.ForeignKey(Medication, on_delete=models.CASCADE, related_name='logs')
    client_id = models.IntegerField()
    reminder_client_id = models.IntegerField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS)
    logged_at = models.DateTimeField()

    class Meta:
        unique_together = ('medication', 'client_id')
        ordering = ['-logged_at']