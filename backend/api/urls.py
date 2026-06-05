from django.urls import path
from api import views

urlpatterns = [
    path('calculate/', views.api_calculate, name='api_calculate'),
    path('profile/<str:user_id>/', views.api_profile_detail, name='api_profile_detail'),
    path('profiles/', views.api_profile_list, name='api_profile_list'),
]
