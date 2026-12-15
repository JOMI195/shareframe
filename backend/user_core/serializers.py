from djoser.serializers import UserCreateSerializer as BaseUserCreateSerializer
from djoser.serializers import UserSerializer as BaseUserSerializer
from rest_framework import serializers

from user_accounts.serializers import AccountRetrieveSerializer, AccountUpdateSerializer

from .models import User
from .placeholder import is_placeholder_email
from .validation import is_username_allowed


class UsernameBlacklistMixin:
    def validate_username(self, value):
        if not is_username_allowed(value):
            raise serializers.ValidationError(
                "The username contains sensitive or problematic terms."
            )
        return value


class UserRetrieveSerializer(BaseUserSerializer):
    account = AccountRetrieveSerializer()

    class Meta(BaseUserSerializer.Meta):
        model = User
        fields = ("id", "email", "username", "account")


class UserCreateSerializer(UsernameBlacklistMixin, BaseUserCreateSerializer):
    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            username=validated_data["username"],
            password=validated_data["password"],
        )
        return user


class UserRetrievePatchSerializer(UsernameBlacklistMixin, BaseUserSerializer):
    account = AccountUpdateSerializer()
    has_email = serializers.SerializerMethodField()

    class Meta(BaseUserSerializer.Meta):
        model = User
        fields = ("id", "email", "has_email", "username", "date_joined", "account")
        read_only_fields = ("id", "email", "date_joined")

    def get_has_email(self, obj):
        return not is_placeholder_email(obj.email)

    def update(self, instance, validated_data):
        account_data = validated_data.pop("account", None)

        user = super().update(instance, validated_data)

        if account_data:
            account_serializer = AccountUpdateSerializer(
                instance=user.account, data=account_data, partial=True
            )
            account_serializer.is_valid(raise_exception=True)
            account_serializer.save()

        return user


class EmailChangeRequestSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_email = serializers.EmailField()

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Das Passwort ist falsch.")
        return value

    def validate_new_email(self, value):
        value = User.objects.normalize_email(value)
        if is_placeholder_email(value):
            raise serializers.ValidationError(
                "Bitte gib deine eigene E-Mail-Adresse an."
            )
        if value.lower() == self.context["request"].user.email.lower():
            raise serializers.ValidationError("Das ist bereits deine E-Mail-Adresse.")
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Diese E-Mail ist bereits vergeben.")
        return value


class EmailChangeConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
