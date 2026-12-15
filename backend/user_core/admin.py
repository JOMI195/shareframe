from django.conf import settings
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError, transaction
from django.http import Http404
from django.template.response import TemplateResponse
from django.urls import path

from user_accounts.models import Account

from . import placeholder
from .forms import TempUserCreationForm, UserChangeForm, UserCreationForm
from .models import User

EMAIL_ATTEMPTS = 20


class OwnEmailFilter(admin.SimpleListFilter):
    title = "own email"
    parameter_name = "own_email"

    def lookups(self, request, model_admin):
        return (("yes", "Yes"), ("no", "No, placeholder"))

    def queryset(self, request, queryset):
        if not placeholder.is_enabled() or self.value() not in ("yes", "no"):
            return queryset
        suffix = f"@{settings.PLACEHOLDER_EMAIL_DOMAIN}"
        if self.value() == "no":
            return queryset.filter(email__iendswith=suffix)
        return queryset.exclude(email__iendswith=suffix)


class AccountInline(admin.TabularInline):
    model = Account
    list_display = ["friendship_user_searchable", "friendship_user_search_code"]
    readonly_fields = ("friendship_user_search_code", "avatar")
    extra = 0
    max_num = 1


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    model = User
    form = UserChangeForm
    add_form = UserCreationForm
    inlines = (AccountInline,)
    list_display = (
        "id",
        "email",
        "username",
        "own_email",
        "date_joined",
        "is_staff",
        "is_active",
    )
    list_filter = (
        OwnEmailFilter,
        "date_joined",
        "is_staff",
        "is_active",
    )
    ordering = ("-date_joined",)
    readonly_fields = ("last_login", "date_joined")

    fieldsets = (
        (
            None,
            {
                "fields": (
                    "email",
                    "username",
                    "password",
                )
            },
        ),
        (
            "Important dates",
            {
                "fields": (
                    "last_login",
                    "date_joined",
                )
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "description": 'No email known? Use "Add temp user" on the user list.',
                "fields": (
                    "email",
                    "username",
                    "password1",
                    "password2",
                    "is_staff",
                    "is_active",
                ),
            },
        ),
    )
    search_fields = (
        "email",
        "username",
    )

    @admin.display(boolean=True, description="Own email")
    def own_email(self, obj):
        return not placeholder.is_placeholder_email(obj.email)

    def get_urls(self):
        return [
            path(
                "temp-user/add/",
                self.admin_site.admin_view(self.add_temp_user_view),
                name="user_core_user_add_temp",
            ),
            *super().get_urls(),
        ]

    def changelist_view(self, request, extra_context=None):
        extra_context = {
            **(extra_context or {}),
            "temp_user_enabled": placeholder.is_enabled()
            and self.has_add_permission(request),
        }
        return super().changelist_view(request, extra_context)

    def add_temp_user_view(self, request):
        if not placeholder.is_enabled():
            raise Http404
        if not self.has_add_permission(request):
            raise PermissionDenied

        form = TempUserCreationForm(request.POST or None)
        created = None
        if request.method == "POST" and form.is_valid():
            created = self._create_temp_user(request, form)

        # The password is only in this response; admin_view marks it no-store, and a
        # reload resubmits the form, which then fails on the taken username.
        return TemplateResponse(
            request,
            "admin/user_core/user/add_temp_user.html",
            {
                **self.admin_site.each_context(request),
                "title": "Add temp user",
                "opts": self.model._meta,
                "form": form,
                "created": created,
                "domain": settings.PLACEHOLDER_EMAIL_DOMAIN,
            },
        )

    def _create_temp_user(self, request, form):
        username = form.cleaned_data["username"]
        for _ in range(EMAIL_ATTEMPTS):
            email = placeholder.make_placeholder_email()
            if User.objects.filter(email__iexact=email).exists():
                continue
            password = self._valid_password(User(email=email, username=username))
            try:
                with transaction.atomic():
                    user = User.objects.create_user(
                        email=email,
                        username=username,
                        password=password,
                        is_active=True,
                    )
            except IntegrityError:
                continue
            self.log_addition(request, user, [{"added": {}}])
            return {
                "pk": user.pk,
                "username": username,
                "email": email,
                "password": password,
            }

        form.add_error(None, "No free placeholder address found, please try again.")
        return None

    @staticmethod
    def _valid_password(user):
        while True:
            password = placeholder.make_password()
            try:
                validate_password(password, user)
            except ValidationError:
                continue
            return password

    def save_model(self, request, obj, form, change):
        if not change:
            obj.save()
            Account.objects.create_account(user=obj)
        else:
            obj.save()

    def delete_queryset(self, request, queryset):
        # The bulk delete would skip User.delete().
        for obj in queryset:
            obj.delete()

    def get_actions(self, request):
        """Remove the default delete action."""
        actions = super().get_actions(request)
        if not request.user.is_superuser:
            if "delete_selected" in actions:
                del actions["delete_selected"]
        return actions
